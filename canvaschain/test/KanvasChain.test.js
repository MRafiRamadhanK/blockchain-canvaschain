const { expect } = require('chai');
const { ethers } = require('ethers');
const { readFileSync } = require('fs');
const path = require('path');

// Unit test KanvasChain.sol (TC-SC-01 s.d. TC-SC-07, PRD v1.2 bagian 2.8).
// Jalankan dengan `cmu test`: cmu meng-compile kontrak, menyalakan DevNet
// lokal, lalu mengisi CMU_RPC_URL dan PRIVATE_KEY untuk akun DevNet.

const artifact = JSON.parse(
  readFileSync(path.resolve(__dirname, '../artifacts/KanvasChain.json'), 'utf8')
);
const ABI = artifact.abi;
const BYTECODE = artifact.evm?.bytecode?.object || artifact.bytecode;

const CID = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
const hash = (text) => ethers.sha256(ethers.toUtf8Bytes(text));

// Ambil data revert dari error ethers (lokasinya beda-beda tergantung node).
// DevNet CointMU menaruh data revert di teks pesan error: "(return data: 0x...)".
function revertData(err) {
  const candidates = [err?.data, err?.info?.error?.data, err?.error?.data];
  const direct = candidates.find((d) => typeof d === 'string' && d.startsWith('0x') && d.length > 2);
  if (direct) return direct;
  const text = [err?.info?.error?.message, err?.error?.message, err?.message].filter(Boolean).join(' ');
  const match = text.match(/return data: (0x[0-9a-fA-F]+)/);
  return match ? match[1] : undefined;
}

// Cek bahwa transaksi gagal dengan custom error tertentu (dan argumennya).
async function expectCustomError(contract, promise, errorName, args) {
  try {
    const tx = await promise;
    await tx.wait();
  } catch (err) {
    let decoded = err.revert;
    if (!decoded) {
      const data = revertData(err);
      decoded = data ? contract.interface.parseError(data) : null;
    }
    expect(decoded, `harusnya revert ${errorName}, tapi dapat: ${err.shortMessage || err.message}`)
      .to.not.equal(null);
    expect(decoded.name).to.equal(errorName);
    if (args) {
      expect([...decoded.args].map((a) => (typeof a === 'bigint' ? Number(a) : a))).to.deep.equal(args);
    }
    return;
  }
  throw new Error(`Transaksi tidak revert (harusnya ${errorName})`);
}

describe('KanvasChain', function () {
  this.timeout(60000);

  let provider;
  let owner; // akun DevNet dari cmu
  let other; // akun kedua untuk tes multi-account
  let kc;

  before(async function () {
    // cacheTimeout -1: jangan cache nonce, supaya transaksi beruntun tidak bentrok.
    provider = new ethers.JsonRpcProvider(process.env.CMU_RPC_URL || 'http://127.0.0.1:8555', undefined, {
      cacheTimeout: -1,
    });
    owner = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

    // Buat akun kedua lalu isi saldonya dari akun DevNet.
    const second = ethers.Wallet.createRandom().connect(provider);
    await (await owner.sendTransaction({ to: second.address, value: ethers.parseEther('1') })).wait();
    other = second;
  });

  beforeEach(async function () {
    const factory = new ethers.ContractFactory(ABI, BYTECODE, owner);
    kc = await factory.deploy();
    await kc.waitForDeployment();
  });

  const register = (signer, h, cid, title, artist, medium, year) =>
    kc.connect(signer).registerArtwork(h, cid, title, artist, medium, year);

  it('TC-SC-01: deploy awal, registry masih kosong', async function () {
    expect(await kc.getArtworkCount()).to.equal(0n);
    expect((await kc.getAllArtworks()).length).to.equal(0);
  });

  it('TC-SC-02: registrasi valid tercatat dan event lengkap', async function () {
    const ownerAddr = await owner.getAddress();
    const receipt = await (await register(owner, hash('a'), CID, 'Senja', 'Fazila', 'Oil on Canvas', 2026)).wait();

    const event = receipt.logs.map((log) => kc.interface.parseLog(log)).find((e) => e?.name === 'ArtworkRegistered');
    expect(event, 'event ArtworkRegistered tidak ter-emit').to.not.equal(undefined);
    expect(event.args.imageHash).to.equal(hash('a'));
    expect(event.args.ipfsCid).to.equal(CID);
    expect(event.args.title).to.equal('Senja');
    expect(event.args.artistName).to.equal('Fazila');
    expect(event.args.medium).to.equal('Oil on Canvas');
    expect(event.args.yearCreated).to.equal(2026n);
    expect(event.args.owner).to.equal(ownerAddr);

    const [exists, art] = await kc.verifyArtwork(hash('a'));
    expect(exists).to.equal(true);
    expect(art.owner).to.equal(ownerAddr);
    expect(art.timestamp > 0n).to.equal(true);
  });

  it('TC-SC-03: hash yang sama ditolak (akun sama maupun beda)', async function () {
    await (await register(owner, hash('a'), CID, 'T', 'A', 'M', 2026)).wait();
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'A', 'M', 2026), 'ArtworkAlreadyRegistered', [hash('a')]);
    await expectCustomError(kc, register(other, hash('a'), CID, 'X', 'Y', 'Z', 2020), 'ArtworkAlreadyRegistered', [hash('a')]);
  });

  it('TC-SC-04: input kosong dan tahun tidak valid ditolak', async function () {
    await expectCustomError(kc, register(owner, ethers.ZeroHash, CID, 'T', 'A', 'M', 2026), 'InvalidImageHash');
    await expectCustomError(kc, register(owner, hash('a'), '', 'T', 'A', 'M', 2026), 'EmptyField', ['ipfsCid']);
    await expectCustomError(kc, register(owner, hash('a'), CID, '', 'A', 'M', 2026), 'EmptyField', ['title']);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', '', 'M', 2026), 'EmptyField', ['artistName']);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'A', '', 2026), 'EmptyField', ['medium']);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'A', 'M', 0), 'InvalidYear', [0]);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'A', 'M', 10000), 'InvalidYear', [10000]);
  });

  it('TC-SC-05: teks melebihi batas panjang ditolak', async function () {
    await expectCustomError(kc, register(owner, hash('a'), CID, 'x'.repeat(151), 'A', 'M', 2026), 'FieldTooLong', ['title', 150]);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'x'.repeat(101), 'M', 2026), 'FieldTooLong', ['artistName', 100]);
    await expectCustomError(kc, register(owner, hash('a'), CID, 'T', 'A', 'x'.repeat(101), 2026), 'FieldTooLong', ['medium', 100]);
    await expectCustomError(kc, register(owner, hash('a'), 'x'.repeat(129), 'T', 'A', 'M', 2026), 'FieldTooLong', ['ipfsCid', 128]);

    // Tepat di batas masih diterima.
    await (await register(owner, hash('a'), 'x'.repeat(128), 'x'.repeat(150), 'x'.repeat(100), 'x'.repeat(100), 9999)).wait();
    expect(await kc.getArtworkCount()).to.equal(1n);
  });

  it('TC-SC-06: verifyArtwork membedakan hash terdaftar dan tidak', async function () {
    await (await register(owner, hash('a'), CID, 'T', 'A', 'M', 2026)).wait();

    const [found, art] = await kc.verifyArtwork(hash('a'));
    expect(found).to.equal(true);
    expect(art.title).to.equal('T');

    const [notFound, empty] = await kc.verifyArtwork(hash('tidak-ada'));
    expect(notFound).to.equal(false);
    expect(empty.owner).to.equal(ethers.ZeroAddress);
    expect(empty.timestamp).to.equal(0n);
  });

  it('TC-SC-07: multi-account, getAllArtworks, dan pagination', async function () {
    await (await register(owner, hash('1'), CID, 'T1', 'A', 'M', 2024)).wait();
    await (await register(other, hash('2'), CID, 'T2', 'B', 'M', 2025)).wait();
    await (await register(owner, hash('3'), CID, 'T3', 'A', 'M', 2026)).wait();

    const all = await kc.getAllArtworks();
    expect(all.map((a) => a.title)).to.deep.equal(['T1', 'T2', 'T3']);
    expect(all[0].owner).to.equal(await owner.getAddress());
    expect(all[1].owner).to.equal(await other.getAddress());
    expect(await kc.getArtworkCount()).to.equal(3n);

    expect((await kc.getArtworks(1, 1)).map((a) => a.title)).to.deep.equal(['T2']);
    expect((await kc.getArtworks(1, 10)).map((a) => a.title)).to.deep.equal(['T2', 'T3']);
    expect((await kc.getArtworks(3, 1)).length).to.equal(0);
    expect((await kc.getArtworks(0, 0)).length).to.equal(0);
    expect((await kc.getArtworks(2, ethers.MaxUint256)).length).to.equal(1);
  });
});
